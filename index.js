const { EC2Client, DescribeInstancesCommand, StopInstancesCommand } = require('@aws-sdk/client-ec2');

const ec2Client = new EC2Client({ region: process.env.AWS_REGION || 'us-east-1' });

exports.handler = async (event) => {
    console.log('Starting EC2 instance check and shutdown process');
    
    try {
        const runningInstances = await getRunningInstances();
        
        if (runningInstances.length === 0) {
            console.log('No running instances found');
            return {
                statusCode: 200,
                body: JSON.stringify({
                    message: 'No running instances found',
                    stoppedInstances: []
                })
            };
        }
        
        console.log(`Found ${runningInstances.length} running instances`);
        
        const stoppedInstances = await stopInstances(runningInstances);
        
        return {
            statusCode: 200,
            body: JSON.stringify({
                message: `Successfully stopped ${stoppedInstances.length} instances`,
                stoppedInstances: stoppedInstances
            })
        };
        
    } catch (error) {
        console.error('Error in Lambda function:', error);
        
        return {
            statusCode: 500,
            body: JSON.stringify({
                message: 'Error stopping instances',
                error: error.message
            })
        };
    }
};

async function getRunningInstances() {
    try {
        const command = new DescribeInstancesCommand({
            Filters: [
                {
                    Name: 'instance-state-name',
                    Values: ['running']
                }
            ]
        });
        
        const response = await ec2Client.send(command);
        const instances = [];
        
        response.Reservations.forEach(reservation => {
            reservation.Instances.forEach(instance => {
                instances.push({
                    instanceId: instance.InstanceId,
                    instanceType: instance.InstanceType,
                    launchTime: instance.LaunchTime,
                    name: getInstanceName(instance.Tags)
                });
            });
        });
        
        return instances;
        
    } catch (error) {
        console.error('Error describing instances:', error);
        throw error;
    }
}

async function stopInstances(instances) {
    const instanceIds = instances.map(instance => instance.instanceId);
    const stoppedInstances = [];
    
    try {
        console.log(`Stopping instances: ${instanceIds.join(', ')}`);
        
        const command = new StopInstancesCommand({
            InstanceIds: instanceIds
        });
        
        const response = await ec2Client.send(command);
        
        response.StoppingInstances.forEach(instance => {
            const originalInstance = instances.find(i => i.instanceId === instance.InstanceId);
            stoppedInstances.push({
                instanceId: instance.InstanceId,
                previousState: instance.PreviousState.Name,
                currentState: instance.CurrentState.Name,
                name: originalInstance ? originalInstance.name : 'Unknown'
            });
            
            console.log(`Instance ${instance.InstanceId} (${originalInstance ? originalInstance.name : 'Unknown'}) state changed from ${instance.PreviousState.Name} to ${instance.CurrentState.Name}`);
        });
        
        return stoppedInstances;
        
    } catch (error) {
        console.error('Error stopping instances:', error);
        throw error;
    }
}

function getInstanceName(tags) {
    if (!tags) return 'No Name';
    
    const nameTag = tags.find(tag => tag.Key === 'Name');
    return nameTag ? nameTag.Value : 'No Name';
}